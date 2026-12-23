/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,

  // RNF08: só a landing ("/") aparece nos buscadores. O cabeçalho cobre também
  // respostas que não são HTML (imagens, arquivos estáticos).
  async headers() {
    return [
      {
        source: "/:path+",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
