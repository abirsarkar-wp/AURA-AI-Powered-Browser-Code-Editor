import GitHub from "next-auth/providers/github"
import Google from "next-auth/providers/google"
import type { NextAuthConfig } from "next-auth"

export default{
    // Behind Cloudflare the Host header is set by the platform; Auth.js only auto-trusts it on Vercel
    trustHost: true,
    providers:[
        GitHub({
            clientId:process.env.AUTH_GITHUB_ID,
            clientSecret:process.env.AUTH_GITHUB_SECRET,
            issuer: "https://github.com/login/oauth",
        }),
        // Google is optional: only offered when its OAuth app is configured
        ...(process.env.AUTH_GOOGLE_ID ? [Google({
            clientId:process.env.AUTH_GOOGLE_ID,
            clientSecret:process.env.AUTH_GOOGLE_SECRET,
            issuer: "https://accounts.google.com",
        })] : []),
    ]
} satisfies NextAuthConfig