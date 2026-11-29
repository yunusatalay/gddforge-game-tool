const NotFound = () => (
  <div className="flex min-h-screen items-center justify-center bg-muted">
    <div className="text-center">
      <h1 className="mb-4 text-4xl font-bold">404</h1>
      <p className="mb-4 text-xl text-muted-foreground">Page not found · Sayfa bulunamadı</p>
      <a href={import.meta.env.BASE_URL} className="text-primary underline hover:text-primary/90">
        GDDForge
      </a>
    </div>
  </div>
);

export default NotFound;
