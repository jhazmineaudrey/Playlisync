const file = document.getElementById("FILE"); // file uploader
const audio = document.getElementById("AUDIO"); // you play audio through this
const canvas = document.getElementById("CANVAS"); // the tag we draw our visualizer to
const playlist = document.getElementById("PLAYLIST");
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

let songs = []

file.onchange = () => {
    if (!file.files.length) return;

    const files = Array.from(file.files)

    files.forEach(file => {
        const song = {
            name: file.name.replaceAll(".mp3", ""),
            url: URL.createObjectURL(file)
        };

        songs.push(song);
    });

    updatePlaylist();
}

function updatePlaylist() {
    playlist.innerHTML = "";

    songs.forEach(song => {
        const newSong = document.createElement("div");
        newSong.classList.add("song");

        newSong.innerHTML = `
            <p><b>${song.name}</b></p>
            <audio controls src="${song.url}"></audio>
        `;

        playlist.appendChild(newSong);
    })

}