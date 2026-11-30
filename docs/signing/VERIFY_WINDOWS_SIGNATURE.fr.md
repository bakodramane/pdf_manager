# Vérifier un téléchargement Windows de PDF Manager

*[English version](VERIFY_WINDOWS_SIGNATURE.md)*

## Ce que garantit une signature

Une signature Authenticode confirme **l’identité de l’éditeur du fichier**
et **l’absence de modification depuis la signature**. Elle ne prouve pas
l’absence de vulnérabilités ou de défauts. Windows SmartScreen peut encore
afficher un avertissement pour une nouvelle version signée tant que sa
réputation n’est pas établie.

## État actuel

**Les versions Windows de PDF Manager ne sont pas signées pour le moment.**
Leurs noms se terminent par `-UNSIGNED.exe` et Windows n’affiche pas
d’onglet « Signatures numériques » pour ces fichiers. Pour un fichier non
signé, appuyez-vous sur la somme SHA-256 et la provenance de compilation
ci-dessous, ou utilisez l’[éditeur web](https://bakodramane.github.io/pdf_manager/)
si votre organisation n’autorise pas les logiciels non signés. Les versions
signées seront annoncées dans la [politique de signature de code](CODE_SIGNING_POLICY.md#résumé-en-français),
qui indiquera aussi l’éditeur exact attendu.

## 1. Vérifier la somme de contrôle (toutes les versions)

Dans le dossier de téléchargement, avec PowerShell :

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\PDF-Manager-<version>-Setup.exe'
```

Comparez le résultat avec la ligne correspondante du fichier
`SHA256SUMS.txt` de la version (également affichée sur le site du produit).
La vérification de provenance avec GitHub CLI est décrite dans le
[guide de vérification des versions](../release/verify.md) (en anglais).

## 2. Vérifier la signature dans l’Explorateur Windows (versions signées)

1. Cliquez avec le bouton droit sur le fichier `.exe` et choisissez
   **Propriétés**.
2. Ouvrez l’onglet **Signatures numériques**. S’il est absent, le fichier
   n’est pas signé : ne le considérez pas comme une version signée.
3. Sélectionnez la signature, puis **Détails**. Le message attendu est
   **« Cette signature numérique est correcte. »**
4. Comparez le **nom du signataire** avec l’éditeur indiqué dans la
   [politique de signature de code](CODE_SIGNING_POLICY.md), et vérifiez la
   présence d’une **contre-signature (horodatage)**.

## 3. Vérifier la signature avec PowerShell (versions signées)

```powershell
$sig = Get-AuthenticodeSignature -LiteralPath '.\PDF-Manager-<version>-Setup.exe'
$sig | Format-List Status, StatusMessage
$sig.SignerCertificate | Format-List Subject, Issuer, Thumbprint, NotBefore, NotAfter
$sig.TimeStamperCertificate | Format-List Subject
```

Résultat attendu : `Status : Valid`, un sujet de certificat conforme à
l’éditeur publié et la présence d’un certificat d’horodatage.

| État | Signification | Que faire |
|---|---|---|
| `Valid` | Fichier signé et inchangé, chaîne de confiance reconnue | Vérifiez aussi le nom de l’éditeur |
| `NotSigned` | Aucune signature | Normal uniquement pour les fichiers bêta `-UNSIGNED` |
| `HashMismatch` | Fichier modifié après la signature | **Ne l’exécutez pas** ; supprimez-le et signalez-le |
| `NotTrusted` / `UnknownError` | Chaîne non reconnue (par exemple une signature de test interne) | N’utilisez pas le fichier ; les versions officielles ne portent jamais de signature de test |

Si le SDK Windows est installé, vous pouvez aussi exécuter
`signtool verify /pa /all /v '<fichier>'`.

## 4. Fichiers installés (versions signées)

Après l’installation, l’application et le désinstallateur se trouvent dans
`%LOCALAPPDATA%\Programs\PDF Manager\`. Vérifiez `PDF Manager.exe` et
`Uninstall PDF Manager.exe` de la même façon. Certaines DLL tierces fournies
avec Electron et Chromium ne sont pas signées ou portent la signature de
leur propre éditeur (par exemple Microsoft) : c’est normal.

## Signaler un problème

Si une signature est invalide, désigne un éditeur inattendu ou si une somme
de contrôle ne correspond pas, n’exécutez pas le fichier. Signalez-le de
manière confidentielle selon la procédure décrite dans
[SECURITY.md](../../SECURITY.md).
