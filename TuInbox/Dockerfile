FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY server/TuInbox.csproj server/
RUN dotnet restore server/TuInbox.csproj
COPY server/ server/
COPY site/dist/ site/dist/
COPY chatbot/knowledge.json chatbot/knowledge.json
RUN dotnet publish server/TuInbox.csproj -c Release --no-restore -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app/publish .
ENV PORT=8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
ENV Storage__Path=/data
RUN mkdir -p /data && chown app:app /data
USER $APP_UID
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD ["dotnet", "TuInbox.dll", "--healthcheck"]
ENTRYPOINT ["dotnet","TuInbox.dll"]
