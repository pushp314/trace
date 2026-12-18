import { MAX_SAVE_BYTES } from '@/lib/validation/saveValidation';
import { ApiError } from './errors';

export async function readJsonBodyBounded(
    request: Request,
    maxBytes: number = MAX_SAVE_BYTES + 16_384,
): Promise<unknown> {
    const contentLengthHeader = request.headers.get('content-length');
    if (contentLengthHeader) {
        const declaredLength = Number(contentLengthHeader);
        if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
            throw new ApiError(
                413,
                'PAYLOAD_TOO_LARGE',
                `Request exceeds maximum allowed size (${maxBytes} bytes).`,
            );
        }
    }

    const rawText = await request.text();
    const actualBytes = new TextEncoder().encode(rawText).byteLength;
    if (actualBytes > maxBytes) {
        throw new ApiError(
            413,
            'PAYLOAD_TOO_LARGE',
            `Request exceeds maximum allowed size (${maxBytes} bytes).`,
        );
    }

    if (rawText.trim().length === 0) {
        throw new ApiError(400, 'EMPTY_BODY', 'Request body is required.');
    }

    return JSON.parse(rawText) as unknown;
}
