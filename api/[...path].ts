import { createApp } from '../server/app.ts';

const app = createApp({ serveStaticFiles: false });

export default app.fetch;
