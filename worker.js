export default {
  async fetch(request, env, ctx) {
    const dataSimulasi = {
      status: "sukses",
      pesan: "Halo! Backend saya sudah jalan di Cloudflare!",
      daftar_anime: [
        { judul: "One Piece", episode: 1000 },
        { judul: "Naruto", episode: 720 }
      ]
    };

    return new Response(JSON.stringify(dataSimulasi), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
};
