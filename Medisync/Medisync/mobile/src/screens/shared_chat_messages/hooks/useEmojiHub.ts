import { useState, useEffect } from 'react';

export interface Emoji {
    name: string;
    category: string;
    group: string;
    htmlCode: string[];
    unicode: string[];
}

export interface EmojiWithChar extends Emoji {
    char: string;
}

export const useEmojiHub = () => {
    const [emojis, setEmojis] = useState<EmojiWithChar[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cache, setCache] = useState<Record<string, EmojiWithChar[]>>({});

    const fetchEmojis = async (category: string = 'smileys-and-people') => {
        // If cached, reuse immediately without network or spinner
        if (cache[category]?.length) {
            setEmojis(cache[category]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`https://emojihub.yurace.pro/api/all/category/${category}`);
            if (!response.ok) {
                throw new Error('Failed to fetch emojis');
            }
            const data = await response.json();
            const decoded: EmojiWithChar[] = (data || []).map((item: Emoji) => ({
                ...item,
                char: decodeEmoji(item.htmlCode),
            }));
            setEmojis(decoded);
            setCache(prev => ({ ...prev, [category]: decoded }));
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEmojis();
    }, []);

    const decodeEmoji = (htmlCodes: string[]) => {
        try {
            return htmlCodes.map(code => {
                const decimal = parseInt(code.replace('&#', '').replace(';', ''));
                return String.fromCodePoint(decimal);
            }).join('');
        } catch (e) {
            return '';
        }
    };

    return { emojis, loading, error, fetchEmojis, decodeEmoji };
};
