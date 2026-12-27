
const API_KEY = "AIzaSyDXkkdnLYSah88w3Gr2bIXd2gIiACAdUG0";

async function loadVideos(query = "trending") {
    const container = document.getElementById("videos");
    const heading = document.getElementById("heading");

    heading.textContent = query + " videos";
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

            item.innerHTML = `
                <img src="${video.snippet.thumbnails.medium.url}">
                <h3>${video.snippet.title}</h3>
            `;

            item.addEventListener("click", () => {
                const videoId = video.id.videoId;
                const player = document.getElementById("player");

                player.style.display = "block";
                player.innerHTML = "";

                const iframe = document.createElement("iframe");
                iframe.width = "100%";
                iframe.height = "550";
                iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
                iframe.allow = "autoplay; encrypted-media; picture-in-picture";
                iframe.allowFullscreen = true;
                iframe.referrerPolicy = "origin";

                player.appendChild(iframe);
                player.scrollIntoView();
            });

            container.appendChild(item);
        });

    } catch (error) {
        container.innerHTML = "ERROR: " + error.message;
        console.error(error);
    }
}

function searchVideos() {
    const query = document.getElementById("search").value.trim();

    if (query) {
        document.getElementById("player").style.display = "none";
        loadVideos(query);
    }
}

loadVideos("trending");
