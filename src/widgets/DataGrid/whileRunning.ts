/**
 * Await the task, and if it is still running after `delay` milliseconds, call `onSlow`
 * (to show that something is going on). The function it returns is called when the task
 * is done, whether it succeeds or fails. A task that is quick causes neither call.
 */
export const whileRunning = async <T>(
    task: Promise<T>,
    onSlow: () => () => void,
    delay = 500
): Promise<T> => {
    let onDone: (() => void) | undefined;
    const timer = setTimeout(() => {
        onDone = onSlow();
    }, delay);
    try {
        return await task;
    } finally {
        clearTimeout(timer);
        onDone?.();
    }
};
