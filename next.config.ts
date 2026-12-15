import type {NextConfig} from "next";
const config:NextConfig={
 poweredByHeader:false,
 async headers(){return [
  {source:"/:path*",headers:[
   {key:"Strict-Transport-Security",value:"max-age=63072000; includeSubDomains; preload"},
   {key:"X-Content-Type-Options",value:"nosniff"},
   {key:"X-Frame-Options",value:"SAMEORIGIN"},
   {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
   {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}
  ]},
  {source:"/admin/:path*",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"}]},
  {source:"/pay/:path*",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"}]},
  {source:"/payment/:path*",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"}]},
  {source:"/api/:path*",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"},{key:"Cache-Control",value:"no-store"}]},
  {source:"/telecharger",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"},{key:"Cache-Control",value:"no-store, no-cache, must-revalidate, private"}]},
  {source:"/download/:path*",headers:[{key:"Cache-Control",value:"no-store, no-cache, must-revalidate, private"},{key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"},{key:"Referrer-Policy",value:"no-referrer"}]}
 ]},
};
export default config;
