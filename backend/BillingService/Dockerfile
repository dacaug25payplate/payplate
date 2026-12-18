FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY BillingService.csproj .
RUN dotnet restore BillingService.csproj
COPY . .
RUN dotnet publish BillingService.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:5290
EXPOSE 5290
ENTRYPOINT ["dotnet", "BillingService.dll"]
