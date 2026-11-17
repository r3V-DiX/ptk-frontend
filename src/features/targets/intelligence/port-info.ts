// port-info.ts — plain-language notes for well-known ports (display only, no risk logic).

export interface PortInfo {
    what: string;
    todo: string;
}

export const PORT_INFO: Readonly<Record<number, PortInfo>> = {
    21:  { what: 'File transfer (FTP). Logins and files travel unencrypted.', todo: 'Prefer SFTP, or limit access to trusted IP addresses.' },
    22:  { what: 'Remote login for administrators (SSH).', todo: 'Open to the whole internet, it invites password guessing. Limit it to trusted IP addresses or use a VPN.' },
    23:  { what: 'Remote login (Telnet). Everything is sent unencrypted.', todo: 'Close it and use SSH instead.' },
    25:  { what: 'Mail delivery between servers (SMTP).', todo: 'Only expected on mail servers. Close it if you do not run one.' },
    53:  { what: 'Answers DNS lookups, which turn names into addresses.', todo: 'Normal if you run your own DNS. If you do not, consider closing it.' },
    80:  { what: 'Website traffic without encryption (HTTP).', todo: 'Usually fine when it only redirects visitors to HTTPS.' },
    443: { what: 'Website traffic with encryption (HTTPS).', todo: 'Expected for any public website.' },
    445: { what: 'Windows file sharing (SMB).', todo: 'Should not be reachable from the internet. Close it or restrict it to your network.' },
    3306: { what: 'MySQL database connections.', todo: 'Databases should not be public. Limit access to your application servers.' },
    3389: { what: 'Windows remote desktop (RDP).', todo: 'A common attack target. Limit it to a VPN or trusted IP addresses.' },
    5432: { what: 'PostgreSQL database connections.', todo: 'Databases should not be public. Limit access to your application servers.' },
};
