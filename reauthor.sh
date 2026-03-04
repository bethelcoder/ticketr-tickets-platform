#!/bin/sh
cd "/c/Users/nduvh/Desktop/ticket-marketplace-saas-nextjs15-convex-clerk-stripe-connect"
git filter-branch -f --env-filter '
if [ "$GIT_AUTHOR_NAME" = "Sonny Sangha" ]; then
    export GIT_AUTHOR_NAME="bethelcoder"
    export GIT_AUTHOR_EMAIL="nduvheni066@gmail.com"
    export GIT_COMMITTER_NAME="bethelcoder"
    export GIT_COMMITTER_EMAIL="nduvheni066@gmail.com"
fi
' HEAD
