
const API_KEY = "AIzaSyDXkkdnLYSah88w3Gr2bIXd2gIiACAdUG0";

async function loadVideos(query = "trending") {
    const container = document.getElementById("videos");
    const heading = document.getElementById("heading");

    heading.textContent = query === "trending" ? "Recommended" : query;
    container.innerHTML = "Loading videos...";

    try {
        const response = await fetch(
            `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=20&q=${encodeURIComponent(query)}&key=${API_KEY}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error?.message || "YouTube API error");
        }

        container.innerHTML = "";

        data.items.forEach(video => {
            const item = document.createElement("button");
            item.className = "video";
            item.type = "button";

            const thumb = document.createElement("img");
            thumb.src = (video.snippet.thumbnails.high || video.snippet.thumbnails.medium).url;
            thumb.alt = "";
            const title = document.createElement("h3");
            title.textContent = decodeText(video.snippet.title);
            const channel = document.createElement("p");
            channel.textContent = decodeText(video.snippet.channelTitle);
            item.append(thumb, title, channel);

            item.addEventListener("click", () => openPlayer(data.items, data.items.indexOf(video)));

            container.appendChild(item);
        });

    } catch (error) {
        container.innerHTML = "ERROR: " + error.message;
        console.error(error);
    }
}

let queue = [];
let current = 0;
let ytPlayer = null;

const apiReady = new Promise(resolve => {
    window.onYouTubeIframeAPIReady = resolve;
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
});

function openPlayer(videos, index) {
    queue = videos;
    document.getElementById("player").style.display = "flex";
    playAt(index);
    document.getElementById("close-player").focus();
}

async function playAt(index) {
    current = index;
    document.getElementById("now-playing").textContent = decodeText(queue[current].snippet.title);
    document.getElementById("next-video").disabled = current >= queue.length - 1;

    await apiReady;
    // The player may have been closed or changed while the API was loading
    if (document.getElementById("player").style.display === "none" || current !== index) return;

    if (ytPlayer) ytPlayer.destroy();
    const mount = document.createElement("div");
    document.getElementById("stage").replaceChildren(mount);

    ytPlayer = new YT.Player(mount, {
        width: "100%",
        height: "100%",
        videoId: queue[current].id.videoId,
        playerVars: { autoplay: 1, playsinline: 1 },
        events: {
            onStateChange: event => {
                if (event.data === YT.PlayerState.ENDED) playNext();
            }
        }
    });
}

function playNext() {
    if (current < queue.length - 1) playAt(current + 1);
}

function closePlayer() {
    if (ytPlayer) ytPlayer.destroy();
    ytPlayer = null;
    document.getElementById("stage").replaceChildren();
    document.getElementById("player").style.display = "none";
}

document.getElementById("close-player").addEventListener("click", closePlayer);
document.getElementById("next-video").addEventListener("click", playNext);
document.addEventListener("keydown", event => {
    if (event.key === "Escape") closePlayer();
});

function decodeText(text) {
    return new DOMParser().parseFromString(text, "text/html").documentElement.textContent;
}

document.querySelectorAll("[data-q]").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll("[data-q]").forEach(other =>
            other.classList.toggle("active", other.dataset.q === button.dataset.q));
        closePlayer();
        loadVideos(button.dataset.q);
    });
});

function searchVideos() {
    const query = document.getElementById("search").value.trim();

    if (query) {
        closePlayer();
        loadVideos(query);
    }
}

loadVideos("trending");
