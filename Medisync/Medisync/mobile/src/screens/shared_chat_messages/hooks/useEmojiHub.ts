import { useState, useEffect } from 'react';

export interface Emoji {
    name: string;
    category: string;
    group: string;
    htmlCode: string[];
    unicode: string[];
}

export const useEmojiHub = () => {
    const [emojis, setEmojis] = useState<Emoji[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchEmojis = async (category: string = 'smileys-and-people') => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`https://emojihub.yurace.pro/api/all/category/${category}`);
            if (!response.ok) {
                throw new Error('Failed to fetch emojis');
            }
            const data = await response.json();
            setEmojis(data);
        } catch (err: any) {
            setError(err.message);
            console.error('Error fetching emojis:', err);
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
