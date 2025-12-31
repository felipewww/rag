export class LogLoading {
    private loading = true;
    private i = 0;

    stepText = 'Initializing...';

    show() {
        // let i = 0;
        const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏',];

        process.stdout.clearLine(0);
        process.stdout.cursorTo(0);

        if (this.loading) {
            process.stdout.write('\r' + frames[this.i++ % frames.length] + ' ' + this.stepText);
            setTimeout(() => {
                this.show()
            }, 100)
        }
    }

    end() {
        this.loading = false;
    }
}
