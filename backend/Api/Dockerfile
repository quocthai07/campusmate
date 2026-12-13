FROM mcr.microsoft.com/dotnet/aspnet:10.0.16 AS preparer

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS builder

WORKDIR /backend/

COPY CampusMate.Api.csproj .

RUN dotnet restore

COPY . .

RUN dotnet publish CampusMate.Api.csproj \
    -c Release \
    -o /dist/ \
    --no-restore

FROM preparer AS runner

WORKDIR /app/

COPY --from=builder /dist/ /app/

ENTRYPOINT [ "./CampusMate.Api" ]
