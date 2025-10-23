export class AnalyticsService {
  constructor(redis) {
    this.redis = redis;
  }
  async getLinkStats(alias, accountId, startDate, endDate) {
    if (!accountId) {
      throw new Error('Missing accountId for multi-tenant analytics');
    }

    // Tenant-scoped key prefix
    const prefix = `metrics:${accountId}:alias:${alias}`;

    // Total clicks
    const totalClicks = parseInt(await this.redis.get(`${prefix}:total`)) || 0;

    // Daily stats
    const dailyStats = {};

    if (startDate && endDate) {
      // Filter by provided date range
      const start = new Date(startDate);
      const end = new Date(endDate);
      const dates = this.generateDateRange(start, end);

      const pipeline = this.redis.pipeline();
      dates.forEach(date => {
        pipeline.get(`${prefix}:day:${date}`);
      });

      const results = await pipeline.exec();

      dates.forEach((date, index) => {
        const clicks = parseInt(results[index][1]) || 0;
        if (clicks > 0) {
          dailyStats[this.formatDateFromString(date)] = clicks;
        }
      });
    } else {
      // Get all daily keys (tenant-aware)
      const pattern = `${prefix}:day:*`;

      // NOTE: use SCAN instead of KEYS for production safety
      const keys = [];
      let cursor = '0';
      do {
        const [nextCursor, found] = await this.redis.scan(cursor, 'MATCH', pattern, 'COUNT', 500);
        keys.push(...found);
        cursor = nextCursor;
      } while (cursor !== '0');

      if (keys.length > 0) {
        const pipeline = this.redis.pipeline();
        keys.forEach(key => pipeline.get(key));
        const results = await pipeline.exec();

        keys.forEach((key, index) => {
          const clicks = parseInt(results[index][1]) || 0;
          if (clicks > 0) {
            const dateStr = key.split(':').pop(); // extract YYYYMMDD
            dailyStats[this.formatDateFromString(dateStr)] = clicks;
          }
        });
      }
    }

    return {
      alias,
      accountId,
      totalClicks,
      daily: dailyStats
    };
  }

  generateDateRange(startDate, endDate) {
    const dates = [];
    const current = new Date(startDate);
    const end = new Date(endDate);
    
    while (current <= end) {
      const yyyy = current.getUTCFullYear();
      const mm = String(current.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(current.getUTCDate()).padStart(2, '0');
      dates.push(`${yyyy}${mm}${dd}`);
      current.setUTCDate(current.getUTCDate() + 1);
    }
    
    return dates;
  }

  formatDate(dateString) {
    // Convert YYYYMMDD to YYYY-MM-DD
    const year = dateString.substring(0, 4);
    const month = dateString.substring(4, 6);
    const day = dateString.substring(6, 8);
    return `${year}-${month}-${day}`;
  }

  formatDateFromString(dateString) {
    // Convert YYYYMMDD to YYYY-MM-DD
    const year = dateString.substring(0, 4);
    const month = dateString.substring(4, 6);
    const day = dateString.substring(6, 8);
    return `${year}-${month}-${day}`;
  }

  validateDateRange(startDate, endDate) {
    if (!startDate || !endDate) {
      return { valid: true };
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return { valid: false, error: 'Invalid date format. Use YYYY-MM-DD' };
    }

    if (start > end) {
      return { valid: false, error: 'Start date must be before end date' };
    }

    // Check if date range is not too large (e.g., max 1 year)
    const daysDiff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    if (daysDiff > 365) {
      return { valid: false, error: 'Date range cannot exceed 365 days' };
    }

    return { valid: true };
  }
}
