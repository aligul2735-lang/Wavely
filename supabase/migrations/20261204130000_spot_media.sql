-- Wavely: spot kapak fotoğrafı ve fotoğraf kaynağı
alter table spots add column cover_url text;
alter table spots add column cover_credit text;      -- ör. "Unsplash" veya fotoğrafçının adı
alter table schools add column cover_credit text;
