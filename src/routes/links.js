import { Router } from 'express';
import { LinkController } from '../controllers/LinkController.js';
import { AnalyticsController } from '../controllers/AnalyticsController.js';

const router = Router();

// Initialize controller with Redis from app locals

const createLinkController = (req) => {
  const redis = req.app.locals.redis;
  return new LinkController(redis);
};

const createAnalyticsController = (req) => {
  const redis = req.app.locals.redis;
  return new AnalyticsController(redis);
};

router.post('/', async (req, res, next) => {
  const controller = createLinkController(req);
  controller.createLink(req, res, next);
});

router.get('/:alias/stats', async (req, res, next) => {
  const controller = createAnalyticsController(req);
  controller.getLinkStats(req, res, next);
});

export default router;

