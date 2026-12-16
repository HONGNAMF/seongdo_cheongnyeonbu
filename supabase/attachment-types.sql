update storage.buckets set allowed_mime_types = allowed_mime_types || array[
'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
'application/x-hwp','application/haansofthwp','application/vnd.hancom.hwp','application/vnd.hancom.hwpx',
'application/octet-stream','text/csv','image/heic','image/heif','image/bmp','image/tiff'
] where id='youth-private';
