<script>
    import { _ } from 'svelte-i18n';
</script>


<style>
    #custom-tooltip {
        z-index: 10;
    }

    :global(.tooltip) {
		white-space: nowrap;
		position: relative;
		padding-top: 0.35rem;
		border-bottom: 1px solid currentColor;
	}
	
	:global(#tooltip) {
		position: absolute;
		top: 0%;
		/* right: 0.78rem; */
        left: 0;
		transform: translate(-100%, 0);
		box-sizing: border-box;
		padding: 6px 8px;
		border: 1px solid #5f5f6b;
		border-radius: 6px;
		background: #46464f;
		color: #efeff1;
		font-size: 14px;
		line-height: 1.45;
		filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.35));
		width: max-content;
	}

	/* .tooltip carries white-space: nowrap; override it here so the title can
	   wrap onto a second line instead of growing past the viewport. */
	:global(#tooltip .tt-title) {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		max-width: 300px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: normal;
	}

	:global(#tooltip .tt-game) {
		display: block;
		margin-top: 0.1rem;
		font-size: 0.85em;
		font-weight: 600;
		letter-spacing: 0.02em;
		color: #d1b3ff;
	}

	:global(html.tw-root--theme-light #tooltip) {
		border-color: #c8c8d0;
		background: #fff;
		color: #0e0e10;
	}

	:global(html.tw-root--theme-light #tooltip .tt-game) {
		color: #5c16c5;
	}

</style>


<div id="custom-tooltip" style="position: fixed; top: 0px; left: 0px; width: 1px; height: 1px;">
    <div tabindex="-1" role="dialog">
        <div class="pos" style="position: absolute; inset: 0px 0px auto auto;">
            <div class="tw-transition" aria-hidden="false">
                <div tabindex="-1" class="focus-visible" data-focus-visible-added="">
                    <div class="body">
                        <p class="content"></p>
                        <div></div>
                    </div>
                </div>
                <div class="hidden-focusable-elem" tabindex="0" role="button" aria-label={$_('titlePopup.closeDialog')} style="opacity: 0;"></div>
            </div>
        </div>
    </div>
</div>