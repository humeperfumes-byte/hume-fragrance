CREATE TABLE IF NOT EXISTS motion_media (
 id varchar(100) PRIMARY KEY, title varchar(180) NOT NULL, caption text NOT NULL DEFAULT '',
 kind varchar(10) NOT NULL CHECK (kind IN ('image','video')), url text NOT NULL, poster text NOT NULL DEFAULT '',
 featured boolean NOT NULL DEFAULT false, position integer NOT NULL DEFAULT 0,
 provider_file_id text NOT NULL UNIQUE, created_at timestamp NOT NULL DEFAULT now()
);

ALTER TABLE motion_media ADD COLUMN IF NOT EXISTS gallery_group varchar(20) NOT NULL DEFAULT 'production';
