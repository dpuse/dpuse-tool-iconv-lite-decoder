// ── External Dependencies & Registrations
import { getDecoder } from 'iconv-lite';

// ── DPUse Framework
import type { DecoderInterface, TextDecoderLike } from '@dpuse/dpuse-shared';
import { ENCODING_TYPE_CONFIG_MAP, isEncodingTypeId } from '@dpuse/dpuse-shared';

// ── Tools ────────────────────────────────────────────────────────────────────────────────────────────────────────────

export class Tool implements DecoderInterface {
    // A decoder for an encoding by its DPUse id, which the encoding table maps to iconv-lite's name for it. An id
    // iconv-lite has no name for throws a 'RangeError', as the browser's 'TextDecoder' does for a name it does not know.
    // A decode that is not streamed ends the text, so the next one starts afresh, as with 'TextDecoder'. iconv-lite's
    // 'end' cannot be undone, so a new decoder takes over.
    constructDecoder(encodingId: string): TextDecoderLike {
        const iconvLiteDecoderId = isEncodingTypeId(encodingId) ? ENCODING_TYPE_CONFIG_MAP[encodingId].iconvLiteDecoderId : null;
        if (iconvLiteDecoderId == null) throw new RangeError(`iconv-lite cannot decode the '${encodingId}' encoding.`);
        let decoder = getDecoder(iconvLiteDecoderId);
        return {
            encoding: iconvLiteDecoderId,
            decode(input, options): string {
                const text = input == null ? '' : decoder.write(input);
                if (options?.stream === true) return text;
                const endText = decoder.end() ?? '';
                decoder = getDecoder(iconvLiteDecoderId);
                return text + endText;
            }
        };
    }
}
