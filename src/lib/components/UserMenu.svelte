<script lang="ts">
	import LogOut from '@lucide/svelte/icons/log-out';
	import User from '@lucide/svelte/icons/user';

	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';

	let { name, email, image }: { name: string | null; email: string | null; image: string | null } =
		$props();

	function initials(name: string | null, email: string | null): string {
		const source = name?.trim() || email?.trim() || '';
		if (!source) return '?';
		const parts = source.split(/[\s@._-]+/).filter(Boolean);
		return parts
			.slice(0, 2)
			.map((part) => part[0].toUpperCase())
			.join('');
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" class="h-9 gap-2 px-2">
				<Avatar.Root class="size-6">
					{#if image}<Avatar.Image src={image} alt="" />{/if}
					<Avatar.Fallback class="text-[10px]">{initials(name, email)}</Avatar.Fallback>
				</Avatar.Root>
				<span class="hidden max-w-32 truncate text-sm sm:inline">{name ?? email ?? 'Account'}</span>
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-56">
		<DropdownMenu.Label class="flex flex-col gap-0.5">
			<span class="truncate font-medium">{name ?? 'Signed in'}</span>
			{#if email}
				<span class="truncate text-xs font-normal text-muted-foreground">{email}</span>
			{/if}
		</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a href="/dashboard" {...props}><User /> Dashboard</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<!--
			Full RP-initiated logout: clears the local session *and* ends the Keycloak SSO
			session. A POST form rather than a link, so prefetching can never sign anyone out.
		-->
		<form action="/api/auth/federated-logout" method="post" data-sveltekit-reload>
			<DropdownMenu.Item variant="destructive">
				{#snippet child({ props })}
					<button type="submit" class="w-full" {...props}><LogOut /> Sign out</button>
				{/snippet}
			</DropdownMenu.Item>
		</form>
	</DropdownMenu.Content>
</DropdownMenu.Root>
