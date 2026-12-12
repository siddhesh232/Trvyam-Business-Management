using BusinessManagement.Application.Notifications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BusinessManagement.API.Controllers;

[ApiController, Authorize]
[Route("api/v1/notifications")]
public sealed class NotificationsController(INotificationService notifications) : ControllerBase
{
    /// <summary>Low-stock and overdue-payment reminders for the businesses the caller can access.</summary>
    [HttpGet]
    public Task<NotificationsDto> Get(CancellationToken ct) => notifications.GetAsync(ct);
}
