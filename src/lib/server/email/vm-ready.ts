type VmReadyDetails = {
	recipient: string;
	hostname: string;
	image: string;
	packageName: string;
	status: string;
	createdAt: string;
	logoUrl: string;
	manageUrl: string;
	supportUrl: string;
};

function escapeHtml(value: string) {
	return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function httpUrl(value: string) {
	const url = new URL(value);
	if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Email links require an HTTP or HTTPS URL.');
	return url.href;
}

function detailRow(label: string, value: string) {
	return `<tr>
		<th scope="row" style="padding:5px 8px;text-align:left;vertical-align:top;font-size:12px;font-weight:400;color:#5d655d;">${label}</th>
		<td style="padding:5px 8px;text-align:right;vertical-align:top;font-size:12px;font-weight:600;color:#252825;overflow-wrap:anywhere;">${escapeHtml(value)}</td>
	</tr>`;
}

export function renderVmReadyEmail(details: VmReadyDetails) {
	const subject = 'Your Cloudra VM is Ready';
	const recipient = escapeHtml(details.recipient);
	const logoUrl = escapeHtml(httpUrl(details.logoUrl));
	const manageUrl = httpUrl(details.manageUrl);
	const supportUrl = httpUrl(details.supportUrl);
	const html = `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>${subject}</title>
	<style>
		@media only screen and (max-width: 480px) {
			.email-outer { padding: 20px 12px !important; }
			.email-content { padding: 22px 16px !important; }
			.detail-column { display: block !important; width: 100% !important; }
			.support-link { display: block !important; padding-top: 12px !important; text-align: left !important; }
		}
	</style>
</head>
<body style="margin:0;background:#fff;font-family:Arial,Helvetica,sans-serif;color:#252825;">
	<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="min-height:100vh;background:#fff8f3;background:linear-gradient(180deg,#fff 63%,#ffddcc 100%);">
		<tr>
			<td align="center" valign="middle" class="email-outer" style="padding:72px 24px 80px;">
				<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
				<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #eeefed;border-radius:10px;overflow:hidden;box-shadow:0 6px 18px #2d211818;">
					<tr>
						<td align="center" style="padding:27px 20px;background:#e96c31;background:linear-gradient(100deg,#ffa600,#ed5b48);border-radius:9px 9px 0 0;">
							<table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0">
								<tr>
									<td style="padding-right:9px;"><img src="${logoUrl}" width="32" height="35" alt="" style="display:block;border:0;"></td>
									<td style="font-size:26px;line-height:35px;letter-spacing:-1px;color:#fff;">cloudra</td>
								</tr>
							</table>
						</td>
					</tr>
					<tr>
						<td class="email-content" style="padding:34px 22px 28px;font-size:14px;line-height:1.5;">
							<h1 style="margin:0 0 22px;text-align:center;color:#bd3f00;font-size:27px;line-height:1.2;font-weight:600;">${subject}</h1>
							<p style="margin:0 0 17px;">Hi ${recipient},<br>Your virtual machine has been successfully created and is ready to use from the Cloudra Panel.</p>
							<h2 style="margin:0 0 7px;font-size:13px;font-weight:600;">VM Details</h2>
							<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f6f8f6;border-radius:5px;">
								<tr>
									<td class="detail-column" width="50%" valign="top">
										<table width="100%" aria-label="VM identification" cellspacing="0" cellpadding="0" border="0">
											${detailRow('Hostname', details.hostname)}
											${detailRow('Package', details.packageName)}
											${detailRow('Created At', details.createdAt)}
										</table>
									</td>
									<td class="detail-column" width="50%" valign="top">
										<table width="100%" aria-label="VM image and status" cellspacing="0" cellpadding="0" border="0">
											${detailRow('Image', details.image)}
											${detailRow('Status', details.status)}
										</table>
									</td>
								</tr>
							</table>
							<p style="margin:20px 0 16px;">Open your dashboard to manage the VM, monitor its performance, schedule backups, and configure additional services.</p>
							<table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0">
								<tr><td bgcolor="#c24400" style="background:#c24400;border-radius:4px;">
									<a href="${escapeHtml(manageUrl)}" style="display:inline-block;padding:10px 21px;color:#fff;font-size:13px;font-weight:600;text-decoration:none;">Manage VM</a>
								</td></tr>
							</table>
							<p style="margin:22px 0 0;">If you did not request this action or need assistance, please contact our support team.</p>
						</td>
					</tr>
					<tr>
						<td class="email-content" style="padding:20px 22px;background:#252825;border-radius:0 0 9px 9px;color:#fff;">
							<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
								<tr>
									<td>
										<h2 style="margin:0 0 5px;font-size:15px;font-weight:600;color:#fff;">Need assistance?</h2>
										<p style="margin:0;color:#e4e7e4;font-size:12px;line-height:1.4;">Contact our support team for help with your Cloudra service.</p>
									</td>
									<td class="support-link" align="right" style="padding-left:12px;white-space:nowrap;">
										<a href="${escapeHtml(supportUrl)}" style="display:inline-block;padding:7px 12px;border:1px solid #969d96;border-radius:3px;color:#fff;font-size:11px;text-decoration:none;">Contact Us</a>
									</td>
								</tr>
							</table>
						</td>
					</tr>
				</table>
				<!--[if mso]></td></tr></table><![endif]-->
			</td>
		</tr>
	</table>
</body>
</html>`;
	const text = `${subject}

Hi ${details.recipient},
Your virtual machine has been successfully created and is ready to use from the Cloudra Panel.

VM Details
Hostname: ${details.hostname}
Package: ${details.packageName}
Created At: ${details.createdAt}
Image: ${details.image}
Status: ${details.status}

Manage VM: ${manageUrl}
Contact Us: ${supportUrl}`;
	return { subject, html, text };
}
