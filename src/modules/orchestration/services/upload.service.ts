import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

/** Default directory for storing uploaded zip files. */
const UPLOADS_DIR = path.resolve('./uploads');

@Injectable()
export class UploadService {
    private readonly logger = new Logger(UploadService.name);

    constructor() {
        // Ensure the uploads directory exists at startup
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }

    /**
     * Persists the multer-uploaded file to the uploads directory.
     *
     * @param jobId   The job ID used as the filename.
     * @param buffer  The raw file buffer from multer's `memoryStorage`.
     * @returns       The absolute path to the saved zip file.
     */
    saveUpload(jobId: string, buffer: Buffer): string {
        const dest = path.join(UPLOADS_DIR, `${jobId}.zip`);
        fs.writeFileSync(dest, buffer);
        this.logger.log(`Upload saved: ${dest} (${buffer.length} bytes)`);
        return dest;
    }

    /**
     * Deletes the uploaded zip after the job completes or fails.
     */
    cleanupUpload(uploadPath: string): void {
        try {
            if (fs.existsSync(uploadPath)) {
                fs.unlinkSync(uploadPath);
                this.logger.debug(`Upload cleaned up: ${uploadPath}`);
            }
        } catch (err) {
            this.logger.warn(`Failed to clean upload: ${uploadPath} — ${err.message}`);
        }
    }

    /** Resolves the uploads directory (for controllers to avoid magic paths). */
    get uploadsDir(): string {
        return UPLOADS_DIR;
    }
}
