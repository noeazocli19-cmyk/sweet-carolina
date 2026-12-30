import { createApp } from '../server/app';

const app = createApp({ serveStaticFiles: false });

export default app.fetch;
