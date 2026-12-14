<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import { path, useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));
</script>

<Seo lang={data.lang} title={t('cgu.title')} description={t('cgu.desc')} />

<!-- Texte juridique repris tel quel de l'ancien site, dans une seule langue. -->
<article class="wrap-narrow prose">
      <p class="eyebrow">Règles d'utilisation</p>

      <h1>Conditions Générales d'Utilisation</h1>

      <p class="lead">
        Les présentes conditions définissent les règles d'accès et
        d'utilisation de SparksLyse, une plateforme communautaire
        proposant des outils reposant sur des technologies d'intelligence
        artificielle.
      </p>

      <p><strong>Dernière mise à jour :</strong> 21 novembre 2026</p>

      <h2>Article 1 – Objet</h2>
      <p>
        Les présentes Conditions Générales d'Utilisation (ci-après
        « CGU ») définissent les modalités et conditions d'accès et
        d'utilisation de la plateforme SparksLyse, accessible à l'adresse :
        <a href="https://sparkslyse-community.github.io">
          sparkslyse-community.github.io
        </a>.
      </p>
      <p>
        SparksLyse est une plateforme proposant différentes fonctionnalités
        reposant sur des technologies d'intelligence artificielle,
        notamment pour la génération de contenu, l'assistance à la
        programmation, la recherche d'informations et la productivité.
      </p>
      <p>
        Toute utilisation de la plateforme implique la prise de connaissance
        des présentes CGU et leur acceptation.
      </p>

      <h2>Article 2 – Accès au service</h2>
      <p>
        SparksLyse est accessible gratuitement, sous réserve de disposer
        d'une connexion Internet et d'un équipement compatible.
      </p>
      <p>
        Certaines fonctionnalités peuvent dépendre de services externes,
        notamment de fournisseurs d'API ou de modèles d'intelligence
        artificielle. Leur disponibilité peut donc varier indépendamment
        de SparksLyse.
      </p>
      <p>
        L'éditeur se réserve le droit de modifier, suspendre ou supprimer
        certaines fonctionnalités à tout moment.
      </p>

      <h2>Article 3 – Utilisation autorisée et interdictions</h2>
      <p>
        L'utilisateur s'engage à utiliser SparksLyse de manière légale,
        responsable et conforme aux présentes CGU.
      </p>
      <p>Il est notamment interdit de :</p>
      <ul>
        <li>Utiliser le service à des fins illégales ou frauduleuses.</li>
        <li>Porter atteinte aux droits ou à la vie privée d'autrui.</li>
        <li>Harceler, menacer ou diffamer d'autres personnes.</li>
        <li>Générer ou diffuser des contenus illicites.</li>
        <li>Transmettre volontairement des logiciels malveillants.</li>
        <li>Tenter de compromettre la sécurité de la plateforme ou de ses services.</li>
        <li>Contourner les limitations techniques ou les mécanismes de sécurité.</li>
        <li>Utiliser le service pour attaquer des systèmes informatiques.</li>
        <li>Transmettre des informations confidentielles sans autorisation.</li>
      </ul>
      <p>
        L'utilisateur demeure responsable de l'utilisation qu'il fait
        de la plateforme et des contenus qu'il soumet.
      </p>

      <h2>Article 4 – Réponses générées par l'intelligence artificielle</h2>
      <p>
        Les réponses générées par SparksLyse reposent sur des technologies
        d'intelligence artificielle. Elles peuvent contenir des erreurs,
        des informations incomplètes, obsolètes ou inexactes.
      </p>
      <p>
        Les résultats fournis ne constituent pas des conseils professionnels,
        juridiques, médicaux, financiers ou techniques certifiés.
      </p>
      <p>
        L'utilisateur est invité à vérifier les informations importantes
        avant de les utiliser, de les diffuser ou de prendre une décision
        sur leur fondement.
      </p>
      <p>
        SparksLyse ne garantit pas l'exactitude, la pertinence ou
        l'exhaustivité des réponses générées.
      </p>

      <h2>Article 5 – Prompts et données personnelles</h2>
      <p>
        Les messages transmis aux fonctionnalités de discussion peuvent
        être envoyés aux services d'intelligence artificielle utilisés
        par la plateforme.
      </p>
      <p>
        Les modalités de collecte, de traitement et de conservation
        des données sont détaillées dans notre
        <a
          href={path(data.lang, 'politique-confidentialite')}
        >
          Politique de confidentialité
        </a>.
      </p>
      <p>
        L'utilisateur est invité à ne pas transmettre de mots de passe,
        de données bancaires, d'informations sensibles ou de données
        personnelles concernant des tiers sans disposer d'une base
        légale appropriée.
      </p>

      <h2>Article 6 – Propriété intellectuelle</h2>
      <p>
        Le nom SparksLyse, son identité visuelle, son interface et les
        éléments propres à la plateforme sont protégés par les règles
        applicables en matière de propriété intellectuelle.
      </p>
      <p>
        Les composants logiciels open source restent soumis aux licences
        respectives publiées dans le dépôt du projet.
      </p>
      <p>
        L'utilisateur conserve les droits qu'il détient sur les contenus
        qu'il transmet à la plateforme. Il demeure responsable de vérifier
        les droits applicables aux contenus générés ou réutilisés,
        notamment lorsque ceux-ci peuvent porter atteinte aux droits
        de tiers.
      </p>

      <h2>Article 7 – Services tiers</h2>
      <p>
        SparksLyse peut utiliser des services, API, bibliothèques ou
        infrastructures fournis par des prestataires externes.
      </p>
      <p>
        Ces services disposent de leurs propres conditions d'utilisation
        et politiques de confidentialité. Leur fonctionnement et leur
        disponibilité ne dépendent pas nécessairement de l'éditeur
        de SparksLyse.
      </p>

      <h2>Article 8 – Disponibilité du service</h2>
      <p>
        L'éditeur s'efforce de maintenir la plateforme accessible,
        sans toutefois garantir une disponibilité permanente.
      </p>
      <p>
        Des interruptions peuvent survenir en raison d'opérations de
        maintenance, de mises à jour, de pannes techniques ou de
        dysfonctionnements de services tiers.
      </p>

      <h2>Article 9 – Responsabilité</h2>
      <p>
        L'utilisateur utilise SparksLyse sous sa propre responsabilité.
      </p>
      <p>
        Dans les limites autorisées par la loi, l'éditeur ne saurait
        être tenu responsable des dommages résultant d'une mauvaise
        utilisation de la plateforme, des erreurs présentes dans
        les réponses générées ou des indisponibilités provenant
        de services tiers.
      </p>
      <p>
        Aucune disposition des présentes CGU ne limite les droits
        ou garanties dont l'utilisateur bénéficie en vertu de
        dispositions légales impératives.
      </p>

      <h2>Article 10 – Suspension et restriction d'accès</h2>
      <p>
        En cas de violation des présentes CGU ou d'utilisation abusive
        ou illicite du service, l'éditeur se réserve le droit de
        restreindre ou de suspendre l'accès à tout ou partie des
        fonctionnalités de SparksLyse.
      </p>

      <h2>Article 11 – Modification des CGU</h2>
      <p>
        Les présentes CGU peuvent être modifiées à tout moment afin
        de tenir compte des évolutions du service, de ses fonctionnalités
        ou de la réglementation applicable.
      </p>
      <p>
        La version applicable est celle publiée sur cette page.
        La date de dernière mise à jour figure en haut du document.
      </p>

      <h2>Article 12 – Droit applicable et litiges</h2>
      <p>
        Les présentes CGU sont soumises au droit français, sous réserve
        des dispositions impératives applicables.
      </p>
      <p>
        En cas de différend, les parties chercheront prioritairement
        une solution amiable. À défaut, le litige pourra être soumis
        aux juridictions compétentes conformément aux règles légales
        applicables.
      </p>

      <h2>Article 13 – Contact</h2>
      <p>
        Pour toute question relative aux présentes Conditions Générales
        d'Utilisation, vous pouvez contacter l'équipe SparksLyse :
      </p>
      <p>
        <strong>
          <a href="mailto:sparkslyse@marvideo.fr">
            sparkslyse@marvideo.fr
          </a>
        </strong>
      </p>

      <p class="lead">
        © 2026 SparksLyse – Tous droits réservés.
      </p>
    </article>
