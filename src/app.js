import express from 'express';
import linksRouter from './routes/links.js';
import { LinkController } from './controllers/LinkController.js';

export function createApp(redis, logger) {
	const app = express();
	app.use(express.json());

	app.locals.redis = redis;

	// Health check
	app.get('/health', (req, res) => {
		res.json({ status: 'ok' });
	});

	// Links routes
	app.use('/links', linksRouter);

	// Resolve tracking link
	app.get('/:alias', async (req, res, next) => {
		const controller = new LinkController(redis, logger);
		controller.resolveLink(req, res, next);
	});

	// Error handling middleware
	app.use((err, req, res, next) => {
		logger.error(err);
		res.status(err.statusCode || 500).json({ error: err.message || 'Internal Server Error' });
	});

	return app;
}
