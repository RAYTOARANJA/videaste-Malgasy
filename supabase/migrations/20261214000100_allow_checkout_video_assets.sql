-- Allow the admin design-assets bucket to store payment walkthrough videos.
-- Preserve the existing image and font MIME types and raise the object limit to 50 MiB.
update storage.buckets
set
  file_size_limit = 52428800,
  allowed_mime_types = array[
    'font/ttf',
    'font/otf',
    'font/woff',
    'font/woff2',
    'application/font-sfnt',
    'application/vnd.ms-opentype',
    'application/font-woff',
    'application/font-woff2',
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
    'video/mp4',
    'video/webm'
  ]
where id = 'emp-design-assets';
