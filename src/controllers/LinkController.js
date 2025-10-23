import { LinkService } from '../services/LinkService.js';
import { checkRateLimit } from '../lib/rateLimit.js';

export class LinkController {
  constructor(redis) {
    this.linkService = new LinkService(redis);
    this.redis = redis;
  }

  async createLink(req, res, next) {
    try {
      const { url, campaignId, vanity, accountId } = req.body || {};

      // Rate limiting per campaign
      const maxPerMinute = Number(process.env.RATE_LIMIT_PER_MINUTE || 300);
      const allowedAccount = await checkRateLimit(this.redis, `create:account:${accountId}`, maxPerMinute);
      if (!allowedAccount) {
        return res.status(429).json({ error: 'Rate limit exceeded for account' });
      }
      const result = await this.linkService.createLink({ url, campaignId, vanity, accountId });
      res.status(201).json(result);
    } catch (err) {
      if (err.message === 'Alias already exists' || err.message === 'Alias already exists for this account') {
        return res.status(409).json({ error: err.message });
      }
      if (err.message.includes('Invalid') || err.message.includes('Missing')) {
        return res.status(400).json({ error: err.message });
      }
      next(err);
    }
  }

  async resolveLink(req, res, next) {
    try {
      const { alias } = req.params;
      const accountId = req.headers['accountid']; // tenant context
      if (!accountId) {
        return res.status(400).json({ error: 'Missing accountId' });
      }

      const data = await this.linkService.resolveLink(alias, accountId);

      // Record click asynchronously
      this.linkService.recordClick(alias, data.campaignId, accountId).catch(() => {});

      res.redirect(data.url);
    } catch (err) {
      if (err.message === 'Alias not found') {
        return res.status(404).json({ error: err.message });
      }
      next(err);
    }
  }
}

