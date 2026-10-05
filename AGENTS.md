# Architecture Decisions

- Keep repeated news and admin ticket content in typed data collections rendered through reusable components, so item counts and content can change without duplicated markup.
- Preserve `/map` as a redirect to `/tickets`, so existing shared links continue to work after the feature replacement.
- Treat `/admin` as an explicitly demo-only client gate until real role-based authentication is requested, because mock credentials cannot secure privileged data.
