import { Module } from '@nestjs/common';
import { ProfilePhotoController } from './profile-photo.controller';
import { ProfilePhotoService } from './profile-photo.service';
import { StorageModule } from '../storage/storage.module';

/**
 * Per-user profile photos. The 512 x 512 copy is stored in the database
 * (user_profile_photos); the original upload goes to document storage.
 */
@Module({
  imports: [StorageModule],
  controllers: [ProfilePhotoController],
  providers: [ProfilePhotoService],
})
export class ProfilePhotoModule {}
