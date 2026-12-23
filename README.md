# DataBridge

**DataBridge** è una piattaforma didattica di **API Integration** e **Data Transformation** sviluppata in **Java 21 LTS** con **Maven**, senza framework backend.

## Stato attuale

Questa è la configurazione iniziale dello scheletro Maven del progetto: non sono ancora presenti classi applicative né dipendenze di terze parti per parsing o integrazione HTTP.

## Requisiti

- **Java 21 LTS** (`JAVA_HOME` configurato)
- Nessuna installazione globale di Maven necessaria grazie al **Maven Wrapper** (`./mvnw` / `mvnw.cmd`)

## Struttura del progetto

```text
DataBridge/
├── .mvn/
│   └── wrapper/
│       └── maven-wrapper.properties
├── docs/
├── postman/
├── src/
│   ├── main/
│   │   ├── java/
│   │   └── resources/
│   └── test/
│       └── java/
├── .gitignore
├── mvnw
├── mvnw.cmd
├── pom.xml
└── README.md
```

## Comandi utili

### Compilazione

Linux / macOS / Git Bash:

```bash
./mvnw clean compile
```

Windows (PowerShell o CMD):

```powershell
.\mvnw.cmd clean compile
```

### Esecuzione dei test

Linux / macOS / Git Bash:

```bash
./mvnw clean test
```

Windows (PowerShell o CMD):

```powershell
.\mvnw.cmd clean test
```
