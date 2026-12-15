using MediatR;
using VolunteerManagerment.Application.Common.Interfaces;

namespace VolunteerManagerment.Application.Features.Volunteers.Queries.GetVolunteerImportTemplate;

public class GetVolunteerImportTemplateQueryHandler(
    IExcelService excelService
) : IRequestHandler<GetVolunteerImportTemplateQuery, byte[]>
{
    public async Task<byte[]> Handle(GetVolunteerImportTemplateQuery request, CancellationToken cancellationToken)
    {
        var sampleRows = new List<IDictionary<string, object>>
        {
            new Dictionary<string, object>
            {
                ["Email"] = "an.nguyen@dthu.edu.vn",
                ["Họ và tên"] = "Nguyễn Văn An",
                ["MSSV"] = "22115053122101",
                ["Lớp"] = "ĐH CNTT 22A",
                ["Giới tính"] = "Nam",
                ["Ngày sinh"] = "15/08/2004",
                ["Số điện thoại"] = "0912345678",
            },
            new Dictionary<string, object>
            {
                ["Email"] = "bich.tran@dthu.edu.vn",
                ["Họ và tên"] = "Trần Thị Bích",
                ["MSSV"] = "22115053122102",
                ["Lớp"] = "ĐH CNTT 22A",
                ["Giới tính"] = "Nữ",
                ["Ngày sinh"] = "20/11/2004",
                ["Số điện thoại"] = "0987654321",
            },
            new Dictionary<string, object>
            {
                ["Email"] = "long.le@dthu.edu.vn",
                ["Họ và tên"] = "Lê Hoàng Long",
                ["MSSV"] = "",
                ["Lớp"] = "Tình nguyện viên tự do",
                ["Giới tính"] = "Nam",
                ["Ngày sinh"] = "05/03/2004",
                ["Số điện thoại"] = "0901234567",
            },
        };

        return await excelService.CreateExcelAsync(sampleRows, "DanhSachTNV", cancellationToken);
    }
}
