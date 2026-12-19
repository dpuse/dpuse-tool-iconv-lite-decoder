// ── External Dependencies & Registrations
import { describe, expect, it } from 'vitest';

// ── DPUse Framework
import { ENCODING_TYPE_CONFIG_MAP } from '@dpuse/dpuse-shared';

// ── Local Framework
import config from '~/config.json';
import { Tool } from '@/index';

// ── Constants ────────────────────────────────────────────────────────────────────────────────────────────────────────

const REPLACEMENT_CHARACTER = '\u{FFFD}';

// ── Tests ────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('config', () => {
    it('lists exactly the actions the tool implements', () => {
        const implementedActionNames = Object.getOwnPropertyNames(Tool.prototype).filter((name) => name !== 'constructor');

        expect(config.actionNames).toEqual(implementedActionNames);
    });

    it('takes its id from the package name', () => {
        expect(config.id).toBe('dpuse-tool-iconv-lite-decoder');
    });
});

describe('Tool', () => {
    describe('constructDecoder', () => {
        it('decodes text in an encoding the browser cannot read', () => {
            const decoder = new Tool().constructDecoder('cp850');

            expect(decoder.encoding).toBe('cp850');
            expect(decoder.decode(new Uint8Array([0x48, 0x84, 0x94, 0x81, 0xe1]))).toBe('Häöüß');
        });

        it('holds back a character cut in two while streaming, and ends it when the text ends', () => {
            const decoder = new Tool().constructDecoder('utf-32-le');

            expect(decoder.decode(new Uint8Array([0x41, 0, 0]), { stream: true })).toBe('');
            expect(decoder.decode(new Uint8Array([0, 0x42, 0]), { stream: true })).toBe('A');
            expect(decoder.decode()).toBe(REPLACEMENT_CHARACTER);
        });

        it('starts afresh after a decode that is not streamed', () => {
            const decoder = new Tool().constructDecoder('utf-32-le');

            expect(decoder.decode(new Uint8Array([0x41, 0, 0]))).toBe(REPLACEMENT_CHARACTER);
            expect(decoder.decode(new Uint8Array([0x42, 0, 0, 0]))).toBe('B');
        });

        it('puts a replacement character in place of bytes the encoding cannot read', () => {
            const decoder = new Tool().constructDecoder('cp936');

            expect(decoder.decode(new Uint8Array([0x81]))).toBe(REPLACEMENT_CHARACTER);
        });

        // Fails when the encoding table names an encoding the bundled iconv-lite does not have.
        it('constructs a decoder for every encoding the table gives an iconv-lite name', () => {
            const tool = new Tool();
            const encodingTypeConfigs = Object.values(ENCODING_TYPE_CONFIG_MAP).filter(({ iconvLiteDecoderId }) => iconvLiteDecoderId != null);

            for (const { iconvLiteDecoderId, id } of encodingTypeConfigs) expect(tool.constructDecoder(id).encoding, id).toBe(iconvLiteDecoderId);
        });

        it('rejects an encoding iconv-lite cannot decode, and a name the table does not know', () => {
            const tool = new Tool();

            expect(() => tool.constructDecoder('cp273')).toThrow(new RangeError("iconv-lite cannot decode the 'cp273' encoding."));
            expect(() => tool.constructDecoder('not-an-encoding')).toThrow(RangeError);
        });
    });
});
