/**
 * Defines the structure for the blogs state within the application state.
 */
export interface BlogsState {
    /** @type {"notLoaded" | "loading" | "loaded"} */
    status: "notLoaded" | "loading" | "loaded" | "failed";
    loadAttempts: number;
    remoteUrl: string;
    localUrl: string;
    /** @type {"local" | "remote" | undefined}  */
    loadSource: "local" | "remote" | undefined;
    /** @type {number| null} */
    retryHandle: TimeOut | null;
    maxRetries: number;
}
