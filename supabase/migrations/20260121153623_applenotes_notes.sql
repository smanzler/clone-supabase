-- source: apple-notes/notes.sql

create schema if not exists "apple-notes";


  create table "apple-notes"."notes" (
    "id" uuid not null default gen_random_uuid(),
    "title" text,
    "content" jsonb,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone default now(),
    "user_id" uuid not null
      );


alter table "apple-notes"."notes" enable row level security;

CREATE UNIQUE INDEX notes_pkey ON "apple-notes".notes USING btree (id);

alter table "apple-notes"."notes" add constraint "notes_pkey" PRIMARY KEY using index "notes_pkey";

alter table "apple-notes"."notes" add constraint "notes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "apple-notes"."notes" validate constraint "notes_user_id_fkey";


  create policy "Enable all for users based on user_id"
  on "apple-notes"."notes"
  as permissive
  for all
  to public
using ((( SELECT auth.uid() AS uid) = user_id))
with check ((( SELECT auth.uid() AS uid) = user_id));
