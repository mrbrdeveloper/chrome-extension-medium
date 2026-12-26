/// <reference types="../../../globals.d.ts" />
/** @typedef {import("./blog-post").BlogsState} BlogState */
/** @typedef {import("../../controls/control-base.js").ControlBase } ControlBase */
/** @typedef {typeof import("../../io/io.js").IO } IO */


export class BlogPost extends globalThis.MRBR.UI.ControlBase {


    static #targetSelector = "section[data-mrbr-tab-content='home']"
    static #templateSelector = "div[data-mrbr-name='post-container']";

    static #loadingResources;

    static #backgrounImageStyle = "linear-gradient(rgba(0, 0, 0, 0.72), rgba(0, 0, 0, 0.72)), url('{{filename}}')";
    /**
    * @type {Resources}
    */
    static resources = {
        url: undefined
    }
    /**
     * @description Load BlogPosts. Try for remote, fallback to local, and retry until remote is loaded, or maxRetries reached
     * @param {BlogState} blogState 
     * @param {"local"|"remote"} source 
     * @returns 
     */
    static async loadBlogPosts(blogState, source) {
        console.log("Starting loadBlogPosts. Current Source:", blogState.loadSource, "Status:", blogState.status);

        // If already loaded successfully AND the source is remote, we are done.
        if (blogState.status === "loaded" && blogState.loadSource === "remote") {
            console.log("Already loaded remotely. Exiting.");
            return;
        }

        // If we are here, we need to load or refresh.
        blogState.status = "loading";

        // --- Attempt Remote Load First ---
        const result = await globalThis.MRBR.IO.checkNetworkStatus();

        if (result.ok) {
            try {
                console.log("Network OK. Attempting remote load...");
                await this.populateBlogPosts(blogState, "remote");
                // populateBlogPosts handles setting status/loadSource to 'loaded'/'remote' on success
                return;
            } catch (err) {
                console.error("Remote load failed:", err);
                this.setRetry(blogState); // This will schedule a retry for remote
                blogState.status = "failed";
                console.error("Max remote load attempts reached.");
            }
        } else {
            // --- Network Unavailable: Fallback to Local ---
            console.log("Network unavailable. Attempting local load.");
            try {
                await this.populateBlogPosts(blogState, "local");
                this.setRetry(blogState);
                // populateBlogPosts handles setting status/loadSource to 'loaded'/'local' on success
                return;
            } catch (err) {
                console.error("Local load failed:", err);
                // Local failed, queue a retry targeting remote again
                this.setRetry(blogState);
            }
        }
    }

    /**
     * @description Populate the document with BlogPosts
     * @param {BlogState} blogState 
     * @param {"local"|"remote"} source 
     * @returns 
     */
    static async populateBlogPosts(blogState, source) {
        const
            { IO } = globalThis.MRBR;
        try {

            const
                self = this,
                sourcePath = source === "local" ? blogState.localUrl : blogState.remoteUrl,
                blogEntriesUrl = IO.getUrl(sourcePath),
                blogEntries = await fetch(blogEntriesUrl),
                blogJson = await blogEntries.json(),
                blogPosts = blogJson.posts;

            let loadError = null;

            for (const blogEntry of blogPosts) {

                if (!loadError) {
                    try {
                        const
                            { target, url } = blogEntry,
                            resolvedUrl = url.toLowerCase().startsWith("https://",) ? url : IO.getUrl(url),
                            blogIframe = ( /** @type {HTMLIFrameElement} */ (document.body.querySelector(`section[data-mrbr-tab-content='${target}'] iframe`)));
                        if (blogIframe && blogIframe.src != resolvedUrl) {
                            self.onBlogPostLoad(resolvedUrl);
                            blogIframe.src = resolvedUrl;
                        }
                    } catch (err) {
                        loadError = err;
                    }
                }
            }

            if (loadError) {
                blogState.status = "notLoaded";
                throw loadError; // Throw to be caught by caller
            } else {
                blogState.status = "loaded";
                blogState.loadSource = source;
                return true; // Resolve successfully
            }
        } catch (error) {
            blogState.status = "notLoaded";
            // Re-throw the error or a standardized error object
            throw error;
        }
    }

    /**
     * @description Retry loading blog posts until remote is loaded, or maxRetries is hit
     * @param {BlogState} blogState 
    */
    static setRetry(blogState) {
        console.log("setRetry called. Current attempts:", blogState.loadAttempts);
        if (blogState.retryHandle) { clearTimeout(blogState.retryHandle); }
        blogState.retryHandle = null;
        blogState.loadAttempts++;
        if (blogState.loadAttempts > blogState.maxRetries) {
            blogState.status = "failed";
            console.error("Max remote load attempts reached.");
            return;
        }

        // Always retry by calling loadBlogPosts with "remote" source to enforce the desired sequence
        const self = this;
        // Exponential backoff: 2^N * 60 * 1000ms
        const timeout = Math.pow(2, blogState.loadAttempts) * 60 * 1000;
        console.log(`Scheduling retry in ${timeout}ms.`);

        blogState.retryHandle = setTimeout(async () => {
            console.log("setRetry:retrying remote load");
            // Call loadBlogPosts with "remote" here to enforce the retry strategy
            await self.loadBlogPosts(blogState, "remote");
            blogState.retryHandle = null;
        }, timeout);
    }

    /**
     * @description Clear previsous attempts to load blog posts and restart
     * @param {BlogState} blogState 
     * @param {"local"|"remote"} source 
     */
    static restartBlogLoading(blogState, source) {
        blogState.loadAttempts = 0;
        blogState.loadSource = undefined;
        blogState.status = "notLoaded";
        if (blogState.retryHandle) { clearTimeout(blogState.retryHandle); }
        this.loadBlogPosts(blogState, source);
    }

    static onBlogPostLoad(blog) {
        const { IO, Logging: { log } } = globalThis.MRBR;
        log.addLog("info", "blog:loaded", { fileName: blog.replace(IO.baseUrl, "") })
    }

    #fileName;
    #content;
    #title;
    #backgroundImage;
    #src;
    constructor(src, title, content, fileName) {
        super();
        this.#title = title;
        this.#content = content;
        this.#fileName = fileName;
        this.#src = src;
    }

    get src() { return this.#src; }

    get fileName() { return this.#fileName; }
    get content() { return this.#content; }
    get title() { return this.#title; }
    /**
     * Create defaul dom and set the Blog Post background Image
     * @returns {this}
     */
    initialiseDom() {
        super.initialiseDom();
        const
            imageName = this.defaultElement.dataset.mrbrImageName,
            { url } = BlogPost.resources,
            lastIndex = url.lastIndexOf("/"),
            path = url.substring(0, lastIndex) + "/" + imageName;
        this.setBackgroundImageStyle(this.defaultElement, path)
        return this;
    }

    /**
     * 
     * @param {HTMLElement} element 
     * @param {string} fileName 
     */
    setBackgroundImageStyle(element, fileName) {
        element.style.backgroundImage = BlogPost.#backgrounImageStyle.replace("{{filename}}", fileName);

    }

}