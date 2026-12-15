namespace VolunteerManagerment.Application.Common.Interfaces;

public interface IExcelService
{
    Task<List<T>> ReadAsync<T>(Stream stream, CancellationToken cancellationToken = default) where T : class, new();
    Task<byte[]> CreateExcelAsync(IEnumerable<IDictionary<string, object>> rows, string sheetName = "Sheet1", CancellationToken cancellationToken = default);
}
