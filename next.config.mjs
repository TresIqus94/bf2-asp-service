/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['51.68.194.26'],
  async rewrites() {
    return [
      {
        source: '/ASP/:endpoint.aspx',
        destination: '/api/asp/:endpoint',
      },
      {
        source: '/ASP/:endpoint.php',
        destination: '/api/asp/:endpoint',
      },
    ];
  },
};

export default nextConfig;
