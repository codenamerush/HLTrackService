import { AnalyticsService } from '../services/AnalyticsService.js';

export class AnalyticsController {
  constructor(redis) {
    this.analyticsService = new AnalyticsService(redis);
  }

  async getLinkStats(req, res, next) {
    try {
      const { alias } = req.params;
      const { accountid } = req.headers
      const { startDate, endDate } = req.query;
      // Validate date range if provided
      if (startDate || endDate) {
        const validation = this.analyticsService.validateDateRange(startDate, endDate);
        if (!validation.valid) {
          return res.status(400).json({ error: validation.error });
        }
      }

      const stats = await this.analyticsService.getLinkStats(alias, accountid, startDate, endDate);
      res.json(stats);
    } catch (err) {
      next(err);
    }
  }
}
