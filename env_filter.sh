#!/bin/sh
cd "/c/Users/nduvh/Desktop/ticket-marketplace-saas-nextjs15-convex-clerk-stripe-connect"

git filter-branch -f --tree-filter '
if [ -f .env.example ]; then
cat > .env.example << "EOF"
# Clerk Authentication (https://clerk.com)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key_here
CLERK_SECRET_KEY=your_clerk_secret_key_here

# Stripe (https://stripe.com)
STRIPE_SECRET_KEY=your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret_here
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key_here

# Convex (https://convex.dev)
NEXT_PUBLIC_CONVEX_URL=your_convex_url_here
CONVEX_DEPLOYMENT=your_convex_deployment_here
CONVEX_DEPLOY_KEY=your_convex_deploy_key_here

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
EOF
fi
' HEAD
