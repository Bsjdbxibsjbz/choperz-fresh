ALTER TABLE "users"
ADD COLUMN "username" TEXT,
ADD COLUMN "displayUsername" TEXT;

CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
