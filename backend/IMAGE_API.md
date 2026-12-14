# Profile image API

## Upload an avatar

Send `POST /api/users/me/avatar` from the application origin with the signed-in user's Better Auth session cookie. The request is `multipart/form-data` with one file in the `avatar` field. Use `FormData` in the browser so it can set the multipart boundary.

The upload accepts JPEG, PNG, and WebP of up to 5 MiB and 25 megapixels. The backend auto-orients and center-crops the image, writes a static 256 × 256 WebP with metadata stripped, and stores the URL in `User.image`. A successful upload replaces the previous managed avatar. Accounts without an image still use a generated fallback in the UI.

```ts
const body = new FormData();
body.append("avatar", file);

const response = await fetch("/api/users/me/avatar", {
  method: "POST",
  credentials: "include",
  body,
});
```

A successful request returns HTTP `200` with the same-origin image URL.

```json
{
  "image": "/api/avatars/43b8889509507621d65dd4504a0467d5-1c8ff68d-2323-47ad-87be-fc3a48c2b996.webp"
}
```

Use the returned URL as the image source. Refresh the session if other parts of the UI use its cached `user.image`.

| Status | Meaning |
| --- | --- |
| `400 Bad Request` | The file is missing, unreadable, or exceeds the pixel limit, or the multipart request is invalid. |
| `401 Unauthorized` | A valid session is required. |
| `413 Payload Too Large` | The file exceeds 5 MiB. |
| `415 Unsupported Media Type` | The image format is unsupported or the upload is an animated WebP. |

## Read an avatar

`GET /api/avatars/:filename` is public and returns the WebP bytes with `Content-Type: image/webp`. Each upload gets a new filename. Successful reads can be cached as immutable for 24 hours. Invalid filenames and missing files return `404 Not Found`.

## Storage

Compose bind-mounts `./data/avatars/${COMPOSE_PROJECT_NAME}` from the repository by default. The Makefile uses separate `dev` and `prod` project directories. Set `AVATAR_HOST_DIR` in the local Compose environment to choose a dedicated host directory for avatars. Compose sets the mount directory's owner to the container's `node` user. Inside the backend container, `AVATAR_STORAGE_DIR` points to `/app/data/avatars`.

When starting the backend directly from `backend/`, storage defaults to `../data/avatars`. Set the backend's `AVATAR_STORAGE_DIR` to override it. The backend process needs write access to the storage directory. Keep that directory across deployments and back it up with PostgreSQL, which stores the avatar URLs.

## Verify in the app

In account settings, upload an accepted image and reload the page. Open the account's profile in another browser session to check that the new image is served. Replace it and verify that the profile uses the new URL. Try a rejected file and confirm that the current avatar remains visible.
