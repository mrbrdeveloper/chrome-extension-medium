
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