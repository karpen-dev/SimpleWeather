/// <reference path="./bukkit.d.ts" />
/// <reference path="./events.d.ts" />

type EventPriorityName = "LOWEST" | "LOW" | "NORMAL" | "HIGH" | "HIGHEST" | "MONITOR";

interface EventOptions {
    /** Default: NORMAL */
    priority?: EventPriorityName;
    /** Skip the handler when the event was already cancelled. Default: false */
    ignoreCancelled?: boolean;
}

/** The object passed to a command handler. */
interface CommandInfo {
    sender: BukkitCommandSender;
    /** The sender when it is a player, otherwise null. */
    player: BukkitPlayer | null;
    command: any;
    label: string;
    name: string;
    args: string[];
}

interface CommandOptions {
    description?: string;
    usage?: string;
    permission?: string;
    aliases?: string[];
    /** Return the suggestions for the argument being typed (the last entry of cmd.args). */
    tabComplete?: (cmd: CommandInfo) => string[];
}

interface HttpOptions {
    headers?: { [name: string]: string };
    /** Connect and read timeout in milliseconds. Default: 10000 */
    timeout?: number;
    /** Request body (strings are sent as is). */
    body?: string;
}

interface HttpResponse {
    status: number;
    /** true for status 200-299 */
    ok: boolean;
    body: string;
    json(): any;
}

interface JsToBukkitApi {
    /** File name of this script, e.g. "example.js". */
    readonly name: string;
    /** Absolute path of the plugin folder. */
    readonly dataFolder: string;
    readonly server: BukkitServer;
    readonly logger: BukkitLogger;
    readonly console: ScriptConsole;

    onEvent<K extends keyof BukkitEventMap>(eventName: K, callback: (event: BukkitEventMap[K]) => void, options?: EventOptions): JsToBukkitApi;
    onEvent(eventName: string, callback: (event: any) => void, options?: EventOptions): JsToBukkitApi;

    /** Return false to show the usage message. */
    onCommand(name: string, callback: (cmd: CommandInfo) => boolean | void, options?: CommandOptions): JsToBukkitApi;

    onEnable(callback: () => void): JsToBukkitApi;
    onDisable(callback: () => void): JsToBukkitApi;

    // scheduler, delays in server ticks (20 per second); all tasks are cancelled when the script unloads
    runTask(callback: () => void): number;
    runTaskAsync(callback: () => void): number;
    runTaskLater(callback: () => void, ticks: number): number;
    runTaskTimer(callback: () => void, delayTicks: number, periodTicks: number): number;
    cancelTask(id: number): void;

    /**
     * Non-blocking HTTP. The request runs off the main thread and never blocks other scripts;
     * the callback runs on the main thread. `error` is a message string (null on success);
     * HTTP error statuses such as 404 are NOT errors, check `response.ok` / `response.status`.
     */
    http(method: string, url: string, options: HttpOptions | null, callback: (error: string | null, response: HttpResponse | null) => void): void;
    httpGet(url: string, callback: (error: string | null, response: HttpResponse | null) => void): void;
    httpGet(url: string, options: HttpOptions | null, callback: (error: string | null, response: HttpResponse | null) => void): void;
    /** Objects are sent as JSON text. */
    httpPost(url: string, body: string | object, callback: (error: string | null, response: HttpResponse | null) => void): void;
    httpPost(url: string, body: string | object, options: HttpOptions | null, callback: (error: string | null, response: HttpResponse | null) => void): void;

    /** Like Java.type: a handle to a Java class, e.g. type("org.bukkit.Material"). */
    type(className: string): any;
    /** Replaces & colour codes. */
    color(text: string): string;
    broadcast(text: string): void;
    /** Runs a command as the console. */
    dispatchCommand(command: string): boolean;
    getPlayer(name: string): BukkitPlayer | null;
    getOnlinePlayers(): BukkitPlayer[];

    // files, relative to the plugin folder (cannot leave it)
    exists(path: string): boolean;
    readFile(path: string): string;
    writeFile(path: string, text: string): void;
    readJSON<T>(path: string, fallback: T): T;
    writeJSON(path: string, value: any): void;
}

declare const plugin: JsToBukkitApi;
declare const server: BukkitServer;
declare const logger: BukkitLogger;
declare const console: ScriptConsole;
declare const onEvent: JsToBukkitApi["onEvent"];
declare const onCommand: JsToBukkitApi["onCommand"];

declare function setTimeout(callback: (...args: any[]) => void, ms?: number, ...args: any[]): number;
declare function setInterval(callback: (...args: any[]) => void, ms?: number, ...args: any[]): number;
declare function setImmediate(callback: (...args: any[]) => void, ...args: any[]): number;
declare function clearTimeout(id: number): void;
declare function clearInterval(id: number): void;
declare function clearImmediate(id: number): void;

// Java classes that are available as globals
declare const Bukkit: any;
declare const ChatColor: any;
declare const Material: any;
declare const Sound: any;
declare const Particle: any;
declare const GameMode: any;
declare const Location: any;
declare const EntityType: any;
declare const ItemStack: any;
declare const Vector: any;
declare const PotionEffect: any;
declare const PotionEffectType: any;

// Rhino's built-in access to Java: java.io.File, Packages.org.bukkit.Bukkit, ...
declare const java: any;
declare const Packages: any;

declare module "plugin" {
    const api: JsToBukkitApi;
    export = api;
}

declare module "bukkit" {
    const api: JsToBukkitApi;
    export = api;
}

// CommonJS
declare var module: { exports: any };
declare var exports: any;
declare function require(id: "plugin" | "bukkit"): JsToBukkitApi;
declare function require(id: string): any;
