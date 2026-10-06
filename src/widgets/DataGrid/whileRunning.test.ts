import { whileRunning } from './whileRunning';

describe('whileRunning', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const after = (ms: number, value: string, fail = false) =>
        new Promise<string>((resolve, reject) =>
            setTimeout(() => (fail ? reject(new Error(value)) : resolve(value)), ms)
        );

    it('does nothing for a task that is done in time', async () => {
        const onDone = jest.fn();
        const onSlow = jest.fn(() => onDone);
        const result = whileRunning(after(100, 'quick'), onSlow, 500);
        await jest.advanceTimersByTimeAsync(100);
        expect(await result).toBe('quick');
        await jest.advanceTimersByTimeAsync(1000);
        expect(onSlow).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
    });

    it('calls onSlow when the task takes longer, and its result when the task is done', async () => {
        const onDone = jest.fn();
        const onSlow = jest.fn(() => onDone);
        const result = whileRunning(after(2000, 'slow'), onSlow, 500);
        await jest.advanceTimersByTimeAsync(499);
        expect(onSlow).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(1);
        expect(onSlow).toHaveBeenCalledTimes(1);
        expect(onDone).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(1500);
        expect(await result).toBe('slow');
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('calls the result of onSlow when the task fails, and fails too', async () => {
        const onDone = jest.fn();
        const result = whileRunning(after(2000, 'broken', true), () => onDone, 500);
        const outcome = result.then(
            () => 'resolved',
            (error: Error) => error.message
        );
        await jest.advanceTimersByTimeAsync(2000);
        expect(await outcome).toBe('broken');
        expect(onDone).toHaveBeenCalledTimes(1);
    });
});
