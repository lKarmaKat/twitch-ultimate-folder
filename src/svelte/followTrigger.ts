interface Options {
	trigger: () => HTMLElement | undefined;
	place: () => void;
}

/** Keeps an open popover menu glued to its trigger, and closes it once the trigger is scrolled away. */
export function followTrigger(menu: HTMLElement, { trigger, place }: Options) {
	function follow(event: Event) {
		if (event.type === 'scroll' && menu.contains(event.target as Node)) return;
		const button = trigger();
		if (!button) return;
		const box = button.getBoundingClientRect();
		const view = button.closest('.pannel-scroll')?.getBoundingClientRect();
		if (view && (box.bottom <= view.top || box.top >= view.bottom)) menu.hidePopover();
		else place();
	}
	function listen(open: boolean) {
		const method = open ? 'addEventListener' : 'removeEventListener';
		window[method]('scroll', follow, true);
		window[method]('resize', follow);
	}
	const onToggle = (event: Event) => listen((event as ToggleEvent).newState === 'open');
	menu.addEventListener('toggle', onToggle);
	return {
		destroy() {
			listen(false);
			menu.removeEventListener('toggle', onToggle);
		}
	};
}
