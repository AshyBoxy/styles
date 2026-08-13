// ==UserScript==
// @name         AshyBoxy youtube styles script
// @namespace    ashyboxy.xyz/styles/scripts/youtube
// @version      0.1.1
// @description  youtube nonsense
// @author       AshyBoxy
// @updateURL    https://raw.githubusercontent.com/AshyBoxy/styles/refs/heads/master/youtube.user.css
// @downloadURL  https://raw.githubusercontent.com/AshyBoxy/styles/refs/heads/master/youtube.user.css
// @match        https://www.youtube.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @grant        none
// ==/UserScript==

(function () {
    "use strict";
    const logEnable_recVidAvatar = false;
    const logEnable_BelPlayBut = false;
    const belowPlayerButtonsSize = 24;

    const LOGCAT = {
        REC_VID_AVATAR: {
            id: 1,
            name: "RecommendedVideoAvatars"
        },
        BEL_PLAY_BUT: {
            id: 2,
            name: "BelowPlayerButtons"
        }
    };


    console.log("userscript", ytcfg);

    const observer = new MutationObserver((muts) => {
        for (const m of muts) handleMutation(m);
    });
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    console.log("hrm 24");

    function handleMutation(mut) {
        //console.log("mutation", mut);
        for (const node of mut.addedNodes) {
            //console.log("node mutation", node);
            if (node.nodeType !== Node.ELEMENT_NODE) continue;
            //console.log("element mutation", node);
            const sidebarMetadata = node.matches("ytd-watch-flexy[is-two-columns_] #contents yt-lockup-view-model");
            //console.log("sidebarMetadata?", sidebarMetadata);
            //console.log(node);
            if (sidebarMetadata) handleSidebarRelated(node);

            if (node.closest("#primary #below")) handleBelow(node);
        }
    }


    async function handleSidebarRelated(e) {
        log(LOGCAT.REC_VID_AVATAR, "found sidebar recommendation");
        //console.log(e);
        const metadata = e.querySelector(".ytLockupViewModelMetadata > yt-lockup-metadata-view-model");
        if (!metadata) log(LOGCAT.REC_VID_AVATAR, "couldn't find the metadata?");

        if (metadata.hasAttribute("ab-avatar-moved")) return;
        if (metadata.hasAttribute("ab-avatar-touching")) return;
        metadata.setAttribute("ab-avatar-touching", "");

        // metadata is the element with the avatar, text, and menu button as its direct children
        // these are all divs
        const avatar = metadata.children[0];
        const text = metadata.children[1];
        const button = metadata.children[2]; // we don't need this one

        let videoMetaContainer = text.querySelector("&>.ytLockupMetadataViewModelMetadata>yt-content-metadata-view-model");
        let _counter = 0;
        while (!videoMetaContainer) {
            // i think this means we're in the skeleton ui/it hasn't loaded yet
            await waitForMutation(text);
            videoMetaContainer = text.querySelector("&>.ytLockupMetadataViewModelMetadata>yt-content-metadata-view-model");
            _counter++;
            if (_counter > 5) {
                console.warn("gave up waiting for video meta container");
                return;
            }
        }

        let videoTitle;
        // try {
        // the actual text shown on the page is further in at >a>span
        // this errors on mixes at least, which we want to skip anyway. very convenient
        videoTitle = text.querySelector("&>.ytLockupMetadataViewModelHeadingReset").title;
        /* } catch {
            console.log("skipping a not regular video");
        } */
        // nevermind, apparently this function doesn't even run on mixes? i would expect it to, so TODO: look into

        // this is a div, normally it only has a span containing the channel name
        // there should always be at least one more child (for the views and upload time) but there can be more (e.g. new badge)
        const uploader = videoMetaContainer.children[0];
        // the actual content is in >span
        const uploaderText = uploader.textContent.trim();

        uploader.prepend(avatar);

        metadata.setAttribute("ab-avatar-moved", "");
        metadata.removeAttribute("ab-avatar-touching");

        log(LOGCAT.REC_VID_AVATAR, `moved channel avatar of video: "${videoTitle}" by ${uploaderText}`);
    }

    function handleBelow(e) {
        // console.log("handling below");
        // most buttons (not all) seem to be added all at once (as in their tree)

        // TODO: realistically this should just look for yt-animated-icon tags directly?

        if (e.tagName.toLowerCase().includes("dislike") && false) {
            log(LOGCAT.BEL_PLAY_BUT, e);
            function recurse(el, ...l) {
                for (let i = 0; i < el.children.length; i++) {
                    log(LOGCAT.BEL_PLAY_BUT, `child ${l.join(".")}`, el.children[i]);
                    recurse(el.children[i], ...l, i);
                }
            }
            recurse(e, 0);
        }

        const buttonNextIconSelector = "#primary #below ytd-watch-metadata :is(.ytSpecButtonViewModelHost, yt-button-shape) .ytSpecButtonShapeNextIcon";
        const buttonSelector = buttonNextIconSelector + ">:is(span.ytIconWrapperHost, yt-icon)";
        if (e.matches(buttonNextIconSelector + "," + buttonNextIconSelector + buttonSelector)) {
            log(LOGCAT.BEL_PLAY_BUT, "found a button baselevel", e);
            buttonFound(e);
        }


        const bSelector = "#primary #below ytd-watch-metadata";
        if (e.closest(bSelector) && e.tagName.toLowerCase().endsWith("button-view-model")) {
            log(LOGCAT.BEL_PLAY_BUT, "found a button toplevel", e);
            // function recurse(el) {
            //     for (let i = 0; i < el.children.length; i++) {
            //         const ele = el.children[i];
            //         if (e.matches(buttonNextIconSelector + "," + buttonSelector)) buttonFound(e);
            //         recurse(ele);
            //     }
            // }
            // recurse(e);
            const buttons = e.querySelectorAll(buttonNextIconSelector + "," + buttonNextIconSelector + buttonSelector);
            log(LOGCAT.BEL_PLAY_BUT, "button toplevel candidates", buttons);
            buttons.forEach((el) => {
                log(LOGCAT.BEL_PLAY_BUT, "button toplevel candidate i", el);
                buttonFound(el);
            });

            if (e.tagName.toLowerCase() === "segmented-like-dislike-button-view-model") {
                waitForLikeAnimatedIconToShowUp();
                async function waitForLikeAnimatedIconToShowUp() {
                    let found = false;
                    let ic = null;
                    for (let i = 0; i < 10; i++) {
                        const icons = e.querySelectorAll("yt-animated-icon");
                        if (icons.length < 1) {
                            await waitForMutation(e).catch(() => { });
                            continue;
                        }
                        log(LOGCAT.BEL_PLAY_BUT, "finally found animated icon", icons);
                        found = true;
                        ic = icons;
                        break;
                    }
                    if (!found) return log(LOGCAT.BEL_PLAY_BUT, "never found animated icon...");
                    ic.forEach((el) => {
                        el.classList.add("ab-animated-icon-touched");
                        el.setAttribute("size", belowPlayerButtonsSize);
                    });
                }
            }
        }

        async function buttonFound(el) {
            log(LOGCAT.BEL_PLAY_BUT, "found a button", el);

            el.classList.add("ab-button-touched");
            //if (el.matches("span.ytIconWrapperHost, yt-icon")) el.classList.add("ab-is-button");

            // const animatedButtons = el.querySelectorAll("yt-animated-icon");
            // animatedButtons.forEach((eb) => {
            //     log(LOGCAT.BEL_PLAY_BUT, "found an animated button icon", eb);
            // });
            // log(LOGCAT.BEL_PLAY_BUT, "button firstchild firstchild", el.firstElementChild.firstElementChild);
            // yt-animated-icon is added later
            await waitForMutation(el).catch(() => log(LOGCAT.BEL_PLAY_BUT, "uh timeout goofy ahh"));
            log(LOGCAT.BEL_PLAY_BUT, "button firstchild firstchild aw", el.firstElementChild.firstElementChild);
        }
    }

    function waitForMutation(node, timeout = 1000) {
        return new Promise((res, rej) => {
            const t = setTimeout(() => rej("timed out waiting for a mutation"), timeout);

            const o = new MutationObserver((m) => {
                clearTimeout(t);
                res();
            });
            o.observe(node, {
                childList: true,
                subtree: true,
                attributes: true
            });
        });
    }

    function log(cat, ...o) {
        if (!logEnable_recVidAvatar && cat === LOGCAT.REC_VID_AVATAR) return;
        if (!logEnable_BelPlayBut && cat === LOGCAT.BEL_PLAY_BUT) return;
        console.log(`[${cat.name}]`, ...o);
    }
})();

console.log("waow");
