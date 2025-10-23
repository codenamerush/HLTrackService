import Link from '../models/Link.js';
import { customAlphabet } from 'nanoid';
import validator from 'validator';

const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', 7);

export class LinkService {
  constructor(redis) {
    this.redis = redis;
  }

  async createLink({ url, campaignId, vanity, accountId }) {
    // Validate URL
    if (!url || !validator.isURL(url, { require_protocol: true, protocols: ['http', 'https'] })) {
      throw new Error('Invalid or missing url (must be http/https)');
    }

    if (!campaignId || typeof campaignId !== 'string') {
      throw new Error('Missing campaignId');
    }

    if (!accountId || typeof accountId !== 'string') {
      throw new Error('Missing accountId');
    }

    // Generate or use vanity alias
    const alias = vanity && typeof vanity === 'string' && vanity.trim().length > 0
      ? vanity.trim()
      : nanoid();

    const isVanity = Boolean(vanity && vanity.trim().length > 0);

    try {
      const link = await Link.create({ alias, url, campaignId, accountId, isVanity });

      const base = process.env.BASE_SHORT_URL || `http://localhost:${process.env.PORT || 3000}`;

      return {
        alias: link.alias,
        shortUrl: `${base}/${link.alias}`,
        campaignId: link.campaignId,
        accountId: link.accountId
      };
    } catch (err) {
      if (err.code === 11000) {
        if (err.keyPattern && err.keyPattern.alias && err.keyPattern.accountId) {
          throw new Error(`Alias already exists for this account`);
        } else if (err.keyPattern && err.keyPattern.alias) {
          throw new Error(`Alias already exists`);
        }
      }
      throw err;
    }
  }


  async getLinks () {
    return await Link.find({});
  }


  async resolveLink(alias, accountId) {
    const cacheKey = `cache:alias:${accountId}:${alias}`; // tenant-aware cache key
    let cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    // Fetch from database with tenant scoping
    const doc = await Link.findOne({ alias, accountId }).lean();
    if (!doc) {
      throw new Error('Alias not found');
    }

    const data = { 
      url: doc.url, 
      alias: doc.alias, 
      campaignId: doc.campaignId,
      accountId: doc.accountId
    };

    // Cache url data
    await this.redis.set(
      cacheKey,
      JSON.stringify(data),
      'EX',
      process.env.REDIS_CACHE_TTL || 60 * 60 * 24
    );

    return data;
  }


  
  async recordClick(alias, campaignId, accountId) {
    if (!accountId) {
      throw new Error('Missing accountId for multi-tenant tracking');
    }

    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(now.getUTCDate()).padStart(2, '0');
    const hh = String(now.getUTCHours()).padStart(2, '0');

    const dayBucket = `${yyyy}${mm}${dd}`;
    const hourBucket = `${yyyy}${mm}${dd}${hh}`;

    // Configurable retention
    const dayTTL = process.env.REDIS_DAY_TTL || 60 * 60 * 24 * 400; // ~400 days
    const hourTTL = process.env.REDIS_HOUR_TTL || 60 * 60 * 24 * 90; // ~90 days

    const p = this.redis.pipeline();

    // Tenant-scoped metrics
    // Total clicks per alias (per account)
    p.incr(`metrics:${accountId}:alias:${alias}:total`);

    // Daily bucket
    p.incr(`metrics:${accountId}:alias:${alias}:day:${dayBucket}`);
    p.expire(`metrics:${accountId}:alias:${alias}:day:${dayBucket}`, dayTTL);

    // Hourly bucket
    p.incr(`metrics:${accountId}:alias:${alias}:hour:${hourBucket}`);
    p.expire(`metrics:${accountId}:alias:${alias}:hour:${hourBucket}`, hourTTL);

    if (campaignId) {
      p.incr(`metrics:${accountId}:campaign:${campaignId}:total`);
      p.expire(`metrics:${accountId}:campaign:${campaignId}:total`, dayTTL);
    }

    // Execute asynchronously
    p.exec().catch(() => {});
  }

}
