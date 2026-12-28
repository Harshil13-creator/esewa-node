import { createDemoApp } from "./express-checkout";

const port = Number(process.env.PORT ?? 3000);
const baseUrl = process.env.DEMO_BASE_URL ?? `http://localhost:${port}`;
createDemoApp(baseUrl).listen(port, () => console.log(`Sandbox demo: ${baseUrl}`));
