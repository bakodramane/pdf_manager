import type { Server } from "node:http";

export function createPagesServer(base: string, fixtureWorker?: (pathname: string) => string | undefined): Promise<Server>;
